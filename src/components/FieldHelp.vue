<script setup>
import { computed } from "vue";
import { getPolicySource } from "../config/policySources.js";
import { getQueryGuide } from "../config/queryGuides.js";
import QueryGuide from "./QueryGuide.vue";
import SourceCitation from "./SourceCitation.vue";

const props = defineProps({
  /** 供输入框 aria-describedby 关联。 */
  id: { type: String, required: true },
  /** 字段帮助配置：summary、paragraphs、sourceIds、entrySourceIds、queryGuideId。 */
  help: { type: Object, required: true },
  testId: { type: String, default: "" },
});

const paragraphs = computed(() => props.help.paragraphs ?? []);
const sourceIds = computed(() => props.help.sourceIds ?? []);
const entrySources = computed(() =>
  (props.help.entrySourceIds ?? []).map((id) => getPolicySource(id)).filter(Boolean),
);
const queryGuide = computed(() =>
  props.help.queryGuideId ? getQueryGuide(props.help.queryGuideId) : null,
);
</script>

<template>
  <details :id="id" class="field-help" :data-testid="testId || undefined">
    <summary class="field-help__summary">{{ help.summary }}</summary>
    <div class="field-help__body">
      <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>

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

      <QueryGuide v-if="queryGuide" :guide="queryGuide" />
    </div>
  </details>
</template>
