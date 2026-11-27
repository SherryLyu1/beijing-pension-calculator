<script setup>
import { computed } from "vue";
import { getPolicySource } from "../config/policySources.js";

const props = defineProps({
  sourceId: { type: String, required: true },
  /** 链接文字前缀；句子里已经有「依据」时可传空字符串，避免重复。 */
  prefix: { type: String, default: "依据" },
});

const source = computed(() => getPolicySource(props.sourceId));
const label = computed(() => (props.prefix ? `${props.prefix} ${props.sourceId}` : props.sourceId));
</script>

<template>
  <a
    v-if="source"
    class="source-citation"
    :href="`#source-${source.id}`"
    data-source-link
    :title="source.title"
    :aria-label="`依据 ${source.id}：${source.title}`"
  >
    {{ label }}
  </a>
  <span v-else class="source-citation source-citation--missing">{{ label }}</span>
</template>
