<script setup>
import SourceCitation from "./SourceCitation.vue";

defineProps({
  scheme: { type: String, default: "flexible" },
});
</script>

<template>
  <section class="card" data-testid="formula-notes">
    <h2 class="card__title">计算口径与公式</h2>
    <dl class="formula-list">
      <div class="formula-item">
        <dt>基础养老金</dt>
        <dd>
          （退休上一年计发基数 + 本人指数化月平均缴费工资）÷ 2 × 累计缴费年限 × 1%
          <SourceCitation source-id="S01" />
        </dd>
      </div>
      <div class="formula-item">
        <dt>个人账户养老金</dt>
        <dd>
          个人账户储存额 ÷ 计发月数
          <SourceCitation source-id="S01" />
        </dd>
      </div>
      <div class="formula-item">
        <dt>个人账户新增</dt>
        <dd v-if="scheme === 'employee'">
          缴费基数（封顶后的本人工资）× 8%
          <SourceCitation source-id="S01" />
        </dd>
        <dd v-else>
          缴费基数（缴费口径社平工资 × K）× 8%
          <SourceCitation source-id="S01" />
          <SourceCitation source-id="S03" />
        </dd>
      </div>
      <div class="formula-item">
        <dt>未来缴费成本</dt>
        <dd v-if="scheme === 'employee'">
          个人缴费 = 缴费基数 × 8%
          <SourceCitation source-id="S01" />；单位缴费 = 缴费基数 × 16%
          <SourceCitation source-id="S03" />
        </dd>
        <dd v-else>
          缴费基数 × 20%
          <SourceCitation source-id="S01" />
        </dd>
      </div>
      <div class="formula-item">
        <dt>最低缴费年限</dt>
        <dd>
          2030 年起逐步提高，2039 年起为 20 年
          <SourceCitation source-id="S02" />
        </dd>
      </div>
      <div class="formula-item">
        <dt>计发月数</dt>
        <dd>
          按整数退休年龄查表
          <SourceCitation source-id="S01" />
        </dd>
      </div>
    </dl>
    <p class="field-description">
      未来年度工资按增长率 g 从最新官方数据外推，属于模型假设，不是官方数据。
    </p>
  </section>
</template>
