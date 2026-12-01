<script setup>
import { computed, ref } from "vue";
import { getPolicySource } from "../config/policySources.js";
import { QUERY_GUIDE_FEEDBACK_URL } from "../config/queryGuides.js";

const props = defineProps({
  guide: { type: Object, required: true },
});

const entrySources = computed(() =>
  (props.guide.entrySourceIds ?? []).map((id) => getPolicySource(id)).filter(Boolean),
);

const copyStatus = ref("");
const copyFailed = ref("");

/**
 * 非 HTTPS 环境的复制兜底：临时 textarea + execCommand。
 *
 * @param {string} text 要复制的文本。
 * @returns {boolean} 浏览器是否报告复制成功。
 */
function legacyCopy(text) {
  if (typeof document === "undefined" || typeof document.execCommand !== "function") {
    return false;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

/**
 * 复制查询关键词。优先 Clipboard API；非 HTTPS 或权限被拒绝时回退 execCommand；
 * 仍失败则保留可见文本，提示手动选择。
 *
 * @param {string} keyword 要复制的关键词。
 * @returns {Promise<void>}
 */
async function copyKeyword(keyword) {
  copyStatus.value = "";
  copyFailed.value = "";

  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(keyword);
        copyStatus.value = keyword;
        return;
      } catch {
        // 局域网 HTTP 等非安全上下文会拒绝 Clipboard API，继续尝试兼容方案。
      }
    }

    if (legacyCopy(keyword)) {
      copyStatus.value = keyword;
      return;
    }

    throw new Error("copy failed");
  } catch {
    copyFailed.value = keyword;
  }
}
</script>

<template>
  <div class="query-guide" data-testid="query-guide">
    <p class="query-guide__what">{{ guide.what }}</p>

    <div class="query-guide__keywords">
      <span class="query-guide__label">查询词：</span>
      <span v-for="keyword in guide.keywords" :key="keyword" class="query-guide__keyword">
        <code>{{ keyword }}</code>
        <button type="button" class="query-guide__copy" @click="copyKeyword(keyword)">复制</button>
      </span>
    </div>

    <p v-if="copyStatus" class="query-guide__status" role="status">已复制：{{ copyStatus }}</p>
    <p v-else-if="copyFailed" class="query-guide__status" role="status">
      复制失败，请手动选择：{{ copyFailed }}
    </p>

    <ul class="query-guide__channels">
      <li v-for="channel in guide.channels" :key="channel.type" class="query-guide__channel">
        <template v-if="channel.type === 'official'">
          <span class="query-guide__label">{{ channel.label }}：</span>
          <template v-for="(source, index) in entrySources" :key="source.id">
            <a :href="source.url" target="_blank" rel="noopener noreferrer">{{
              source.title
            }}</a><span v-if="index < entrySources.length - 1">、</span>
          </template>
        </template>
        <template v-else-if="channel.type === 'phone'">
          <span class="query-guide__label">{{ channel.label }}：</span>
          <a :href="`tel:${channel.value}`">{{ channel.value }}</a>
        </template>
        <template v-else>
          <span class="query-guide__label">{{ channel.label }}：</span>
          <span>搜</span>
          <template v-for="(term, index) in channel.searchTerms" :key="term">
            <code>{{ term }}</code><span v-if="index < channel.searchTerms.length - 1">或</span>
          </template>
        </template>
      </li>
    </ul>

    <p class="query-guide__notice">
      微信/支付宝为第三方入口，数据以官方为准。查不到时：{{ guide.fallback }}。
    </p>
    <p class="query-guide__meta">
      最后核对：{{ guide.lastVerified }} ·
      <a
        class="query-guide__feedback"
        :href="QUERY_GUIDE_FEEDBACK_URL"
        target="_blank"
        rel="noopener noreferrer"
        >入口变了？反馈</a
      >
    </p>
  </div>
</template>
