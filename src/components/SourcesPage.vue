<script setup>
import { computed } from "vue";
import { POLICY_SOURCES, getPolicySource } from "../config/policySources.js";
import { WAGE_DATA, WAGE_DATA_LAST_VERIFIED, WAGE_DATA_VERSION } from "../data/wageData.js";

const dataInfo = computed(() => ({
  version: WAGE_DATA_VERSION,
  cutoff: WAGE_DATA.reduce((max, record) => Math.max(max, record.year), 0),
  lastVerified: WAGE_DATA_LAST_VERIFIED,
}));

/** 官方查询入口同样从 policySources 读取，避免在组件里硬编码 URL。 */
const querySources = computed(() =>
  ["S06", "S07"].map((id) => getPolicySource(id)).filter(Boolean),
);

/**
 * 合并文号与日期；两者缺失时只显示一个破折号。
 *
 * @param {{ documentNumber: string, date: string }} source 来源记录。
 * @returns {string} 展示文本。
 */
function sourceMeta(source) {
  return [source.documentNumber, source.date].filter((value) => value && value !== "—").join(" · ");
}
</script>

<template>
  <div class="sources-page" data-testid="sources-page">
    <section class="card">
      <h2 class="card__title">数据与政策来源</h2>
      <p class="alert alert--warning" data-testid="policy-disclaimer" role="note">
        政策与数据可能更新，以官方发布为准。
      </p>
      <dl class="meta-grid">
        <div class="meta-item">
          <dt>数据版本</dt>
          <dd>{{ dataInfo.version }}</dd>
        </div>
        <div class="meta-item">
          <dt>数据截止年份</dt>
          <dd>{{ dataInfo.cutoff }} 年</dd>
        </div>
        <div class="meta-item">
          <dt>最后核验日期</dt>
          <dd>{{ dataInfo.lastVerified }}</dd>
        </div>
      </dl>
      <p class="field-description">
        以下文件与查询入口用于核对测算参数、公式和数据口径。链接失效时，可按标题和文号自行检索。
      </p>
    </section>

    <section class="card">
      <h2 class="card__title">官方文件与数据来源</h2>
      <ol class="source-list">
        <li
          v-for="source in POLICY_SOURCES"
          :id="`source-${source.id}`"
          :key="source.id"
          class="source-card"
          :data-testid="`source-${source.id}`"
          tabindex="-1"
        >
          <div class="source-card__head">
            <span class="source-card__id">{{ source.id }}</span>
            <h3 class="source-card__title">{{ source.title }}</h3>
          </div>
          <dl class="source-card__meta">
            <div>
              <dt>发文机关</dt>
              <dd>{{ source.issuer }}</dd>
            </div>
            <div>
              <dt>文号 / 日期</dt>
              <dd>{{ sourceMeta(source) || "—" }}</dd>
            </div>
            <div>
              <dt>用途</dt>
              <dd>{{ source.purpose }}</dd>
            </div>
            <div>
              <dt>最后核验</dt>
              <dd>{{ source.lastVerified }}</dd>
            </div>
          </dl>
          <a class="source-card__link" :href="source.url" target="_blank" rel="noopener noreferrer">
            访问官方来源
          </a>
        </li>
      </ol>
    </section>

    <section class="card">
      <h2 class="card__title">官方查询入口</h2>
      <ul class="source-links">
        <li v-for="source in querySources" :key="source.id">
          <a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.title }}</a>
          ：{{ source.purpose }}。
        </li>
        <li>北京人社 APP / 12333 服务热线，或北京市各社保经办机构。</li>
      </ul>
      <p class="field-description">
        录入数据前，建议先从个人权益记录单核对历史累计缴费年限、历年缴费基数和个人账户累计储存额。
      </p>
    </section>

    <section class="card">
      <h2 class="card__title">免责声明</h2>
      <p>
        本工具为个人养老规划辅助工具，不是官方养老金核定系统。测算结果基于用户输入、公开政策和模型假设，可能与社保经办机构的正式核定结果存在差异。
      </p>
      <p>政策可能调整，数据可能更新。使用前请以官方最新发布为准。</p>
      <p>本工具不构成任何投资、财务或法律建议。</p>
    </section>
  </div>
</template>
