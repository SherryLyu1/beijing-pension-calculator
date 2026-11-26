<script setup>
defineProps({
  dataInfo: { type: Object, required: true },
});
</script>

<template>
  <section class="model-caveats" data-testid="model-caveats" aria-labelledby="model-caveats-title">
    <h3 id="model-caveats-title" class="model-caveats__title">模型口径与限制</h3>
    <ul class="model-caveats__list">
      <li>
        数据版本 {{ dataInfo.version }} · 数据截止 {{ dataInfo.cutoff }} 年 · 最后核验
        {{ dataInfo.lastVerified }}。
      </li>
      <li>个人账户不计利息（V1.0 口径，依据 S01）；个人账户养老金按储存额除以计发月数计算。</li>
      <li>退休年龄只支持整数，非整岁不按月折算（依据 S01）。</li>
      <li>不计算过渡性养老金，不适用于有视同缴费年限的用户（依据 S02、S04）。</li>
      <li>结果为静态名义值，不含退休后调整、通胀、年金/补贴（依据 S05）。</li>
      <li>本工具不是官方核定系统，结果仅供参考。</li>
    </ul>
  </section>
</template>
