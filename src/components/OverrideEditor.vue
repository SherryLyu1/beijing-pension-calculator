<script setup>
import { computed, reactive, ref } from "vue";
import { formatNumber } from "../utils/format.js";
import DataSourceBadge from "./DataSourceBadge.vue";

const props = defineProps({
  overrides: { type: Array, default: () => [] },
  error: { type: String, default: "" },
});

const emit = defineEmits(["add-override", "remove-override"]);

const year = ref("");
const contributionWage = ref("");
const pensionBase = ref("");
const remark = ref("");
const confirmed = ref(false);
const localError = ref("");
const invalidFields = reactive({
  year: false,
  contributionWage: false,
  pensionBase: false,
});

/** 父级错误优先展示；本地校验错误在父级未报错时展示。 */
const displayedError = computed(() => props.error || localError.value);

/**
 * 把输入框文本解析为可选的有限数值。
 *
 * @param {string} raw 输入框原始文本。
 * @returns {{ value: number|null, valid: boolean }} 解析结果。
 */
function parseOptionalNumber(raw) {
  if (raw === "" || raw == null) {
    return { value: null, valid: true };
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return { value: null, valid: false };
  }
  return { value: parsed, valid: true };
}

/**
 * 清空表单及校验状态。
 *
 * @returns {void}
 */
/**
 * 格式化可空的元/月金额；缺失时只显示破折号，不附加单位。
 *
 * @param {number|null|undefined} value 金额。
 * @returns {string} 展示文本。
 */
function formatAmount(value) {
  return value == null ? "—" : `${formatNumber(value, 2)} 元/月`;
}

/**
 * 清空表单及校验状态。
 *
 * @returns {void}
 */
function resetForm() {
  year.value = "";
  contributionWage.value = "";
  pensionBase.value = "";
  remark.value = "";
  confirmed.value = false;
  localError.value = "";
  invalidFields.year = false;
  invalidFields.contributionWage = false;
  invalidFields.pensionBase = false;
}

/**
 * 校验并提交一条覆盖记录；本地校验通过后重置表单。
 * 重复年份在这里先拦截，父级状态层仍会再做一次校验。
 *
 * @returns {void}
 */
function submit() {
  localError.value = "";
  invalidFields.year = false;
  invalidFields.contributionWage = false;
  invalidFields.pensionBase = false;

  if (!confirmed.value) {
    localError.value = "请先勾选确认，再进行覆盖";
    return;
  }

  const yearNumber = Number(year.value);
  if (
    year.value === "" ||
    !Number.isInteger(yearNumber) ||
    yearNumber < 2000 ||
    yearNumber > 2200
  ) {
    invalidFields.year = true;
    localError.value = "年份必须是 2000–2200 之间的整数";
    return;
  }

  const contribution = parseOptionalNumber(contributionWage.value);
  if (!contribution.valid || (contribution.value != null && contribution.value <= 0)) {
    invalidFields.contributionWage = true;
    localError.value = "缴费口径必须为正数";
    return;
  }

  const pension = parseOptionalNumber(pensionBase.value);
  if (!pension.valid || (pension.value != null && pension.value <= 0)) {
    invalidFields.pensionBase = true;
    localError.value = "待遇口径必须为正数";
    return;
  }

  if (contribution.value == null && pension.value == null) {
    localError.value = "缴费口径与待遇口径至少填写一项";
    return;
  }

  if (props.overrides.some((override) => override.year === yearNumber)) {
    invalidFields.year = true;
    localError.value = "该年份已有覆盖，请先删除";
    return;
  }

  emit("add-override", {
    year: yearNumber,
    contributionWage: contribution.value,
    pensionBase: pension.value,
    remark: remark.value.trim(),
  });
  resetForm();
}
</script>

<template>
  <details class="override-editor" data-testid="override-editor">
    <summary class="override-editor__summary">高级：覆盖某一年数据（用于假设分析）</summary>

    <p class="field-description override-editor__note">
      覆盖只保存在本机，用于假设分析；不会修改内置官方数据。
    </p>

    <form class="override-form" novalidate @submit.prevent="submit">
      <div class="override-form__grid">
        <div class="input-field">
          <label class="input-field__label" for="override-year">年份</label>
          <input
            id="override-year"
            v-model="year"
            class="input-field__input"
            type="number"
            min="2000"
            max="2200"
            step="1"
            :aria-invalid="invalidFields.year ? 'true' : 'false'"
            :aria-describedby="displayedError ? 'override-error' : undefined"
          />
        </div>

        <div class="input-field">
          <label class="input-field__label" for="override-contribution-wage">
            缴费口径（元/月，可选）
          </label>
          <input
            id="override-contribution-wage"
            v-model="contributionWage"
            class="input-field__input"
            type="number"
            min="0.01"
            step="0.01"
            :aria-invalid="invalidFields.contributionWage ? 'true' : 'false'"
            :aria-describedby="displayedError ? 'override-error' : undefined"
          />
        </div>

        <div class="input-field">
          <label class="input-field__label" for="override-pension-base">
            待遇口径（元/月，可选）
          </label>
          <input
            id="override-pension-base"
            v-model="pensionBase"
            class="input-field__input"
            type="number"
            min="0.01"
            step="0.01"
            :aria-invalid="invalidFields.pensionBase ? 'true' : 'false'"
            :aria-describedby="displayedError ? 'override-error' : undefined"
          />
        </div>

        <div class="input-field">
          <label class="input-field__label" for="override-remark">备注（可选）</label>
          <input
            id="override-remark"
            v-model="remark"
            class="input-field__input"
            type="text"
            placeholder="例如：假设工资增长更快"
          />
        </div>
      </div>

      <label class="override-form__confirm" for="override-confirm">
        <input id="override-confirm" v-model="confirmed" type="checkbox" />
        我确认这是用于假设分析的临时覆盖，不是官方数据
      </label>

      <p
        v-if="displayedError"
        id="override-error"
        class="field-error"
        data-testid="override-error"
        role="alert"
      >
        {{ displayedError }}
      </p>

      <button
        class="button button--secondary"
        type="submit"
        data-testid="override-save"
        :disabled="!confirmed"
      >
        保存覆盖
      </button>
    </form>

    <div class="override-list" data-testid="override-list">
      <h3 class="override-list__title">已有覆盖</h3>
      <p v-if="overrides.length === 0" class="field-description">暂无覆盖记录。</p>
      <ul v-else class="override-list__items">
        <li
          v-for="override in overrides"
          :key="override.year"
          class="override-list__item"
          :data-testid="`override-item-${override.year}`"
        >
          <div class="override-list__head">
            <span class="override-list__year">{{ override.year }} 年</span>
            <DataSourceBadge source="override" />
          </div>
          <p class="override-list__values">
            缴费口径：{{ formatAmount(override.contributionWage) }}；待遇口径：{{
              formatAmount(override.pensionBase)
            }}
          </p>
          <p v-if="override.remark" class="override-list__remark">备注：{{ override.remark }}</p>
          <p class="override-list__updated">更新：{{ override.updatedAt ?? "—" }}</p>
          <button
            class="button button--secondary button--small"
            type="button"
            :data-testid="`remove-override-${override.year}`"
            @click="emit('remove-override', override.year)"
          >
            删除
          </button>
        </li>
      </ul>
    </div>
  </details>
</template>
