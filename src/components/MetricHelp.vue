<script setup>
import { computed } from "vue";
import SourceCitation from "./SourceCitation.vue";

const props = defineProps({
  /** 供结果值 aria-describedby 关联。 */
  id: { type: String, required: true },
  /** 指标解释配置：summary、paragraphs、sourceIds。 */
  help: { type: Object, required: true },
});

const sourceIds = computed(() => props.help.sourceIds ?? []);
</script>

<template>
  <details :id="id" class="metric-help">
    <summary class="metric-help__summary">{{ help.summary }}</summary>
    <div class="metric-help__body">
      <p v-for="(paragraph, index) in help.paragraphs" :key="index">{{ paragraph }}</p>
      <p v-if="sourceIds.length" class="metric-help__sources">
        依据
        <template v-for="(sourceId, index) in sourceIds" :key="sourceId">
          <SourceCitation :source-id="sourceId" prefix="" /><span
            v-if="index < sourceIds.length - 1"
            >、</span
          >
        </template>
      </p>
    </div>
  </details>
</template>
