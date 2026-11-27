<script setup>
import { computed } from "vue";
import SourceCitation from "./SourceCitation.vue";

const props = defineProps({
  dataInfo: { type: Object, default: () => ({}) },
  scheme: { type: String, default: "flexible" },
});

/** dataInfo 可能为 null（外部直接调用或数据未加载），统一回退为空对象。 */
const info = computed(() => props.dataInfo ?? {});

const versionText = computed(() => info.value.version ?? "—");
const cutoffText = computed(() =>
  Number.isFinite(info.value.cutoff) ? `${info.value.cutoff} 年` : "—",
);
const lastVerifiedText = computed(() => info.value.lastVerified ?? "—");
</script>

<template>
  <section class="model-caveats" data-testid="model-caveats" aria-labelledby="model-caveats-title">
    <h3 id="model-caveats-title" class="model-caveats__title">模型口径与限制</h3>
    <ul class="model-caveats__list">
      <li>
        数据版本 {{ versionText }} · 数据截止 {{ cutoffText }} · 最后核验
        {{ lastVerifiedText }}。数据来源
        <SourceCitation source-id="S04" prefix="" />、<SourceCitation source-id="S05" prefix="" />。
      </li>
      <li v-if="scheme === 'employee'">
        职工模式：个人缴费 8%、单位缴费 16%，仅个人 8% 进入个人账户；单位缴费不参与个人回本（依据
        <SourceCitation source-id="S01" prefix="" />、<SourceCitation
          source-id="S03"
          prefix=""
        />）。
      </li>
      <li v-if="scheme === 'employee'">
        个人账户新增按缴费基数（封顶后的本人工资）的 8% 计入（依据
        <SourceCitation source-id="S01" prefix="" />）。
      </li>
      <li v-else>
        个人账户新增按缴费基数（缴费口径社平工资 × K）的 8% 计入，随 K 变化（依据
        <SourceCitation source-id="S01" prefix="" />、<SourceCitation
          source-id="S03"
          prefix=""
        />）。
      </li>
      <li>
        V1.0 不计个人账户利息（记账利率来源
        <SourceCitation source-id="S09" prefix="" />，V1.1 再启用）。
      </li>
      <li>退休年龄只支持整数，计发月数按 <SourceCitation source-id="S01" prefix="" /> 表取整。</li>
      <li>
        不计算过渡性养老金，不适用于有视同缴费年限的用户（依据
        <SourceCitation source-id="S01" prefix="" />）。
      </li>
      <li>结果为静态名义值，不含退休后调整、通胀、年金/补贴。</li>
      <li>本工具不是官方核定系统，结果仅供参考。政策可能调整，以官方发布为准。</li>
      <li>
        政策来源见
        <a href="#source-S01" data-source-link class="source-citation">「来源与说明」页</a>
        （S01–S09）。
      </li>
    </ul>
  </section>
</template>
