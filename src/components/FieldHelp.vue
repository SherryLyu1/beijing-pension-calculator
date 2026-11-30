<script setup>
import { computed } from "vue";
import { getPolicySource } from "../config/policySources.js";
import SourceCitation from "./SourceCitation.vue";

const props = defineProps({
  /** 供输入框 aria-describedby 关联。 */
  id: { type: String, required: true },
  /** 字段帮助配置；传入后忽略 summary 和默认插槽。 */
  help: { type: Object, default: null },
  /** 旧接口：仅标题，迁移期保留。 */
  summary: { type: String, default: "" },
  testId: { type: String, default: "" },
});

const summaryText = computed(() => props.help?.summary ?? props.summary);
const paragraphs = computed(() => props.help?.paragraphs ?? []);
const sourceIds = computed(() => props.help?.sourceIds ?? []);
const entrySources = computed(() =>
  (props.help?.entrySourceIds ?? []).map((id) => getPolicySource(id)).filter(Boolean),
);
</script>

<template>
  <details :id="id" class="field-help" :data-testid="testId || undefined">
    <summary class="field-help__summary">{{ summaryText }}</summary>
    <div class="field-help__body">
      <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>
      <slot />

      <p v-if="sourceIds.length" class="field-help__sources">
        依据
        <template v-for="(sourceId, index) in sourceIds" :key="sourceId">
          <SourceCitation :source-id="sourceId" prefix="" /><span
            v-if="index < sourceIds.length - 1"
            >、</span
          >
        </template>
      </p>

      <p v-if="entrySources.length" class="field-help__entries">
        官方查询入口：
        <template v-for="(source, index) in entrySources" :key="source.id">
          <a :href="source.url" target="_blank" rel="noopener noreferrer">{{
            source.title
          }}</a><span v-if="index < entrySources.length - 1">、</span>
        </template>
      </p>
    </div>
  </details>
</template>
