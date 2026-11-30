<script setup>
import { getPolicySource } from "../config/policySources.js";

const channels = ["S06", "S07"].map((id) => getPolicySource(id)).filter(Boolean);
</script>

<template>
  <aside class="getting-started" data-testid="getting-started">
    <h2 class="getting-started__title">不知道填什么？先做这三步</h2>
    <ol class="getting-started__steps">
      <li>
        查个人权益记录单：<template v-for="(channel, index) in channels" :key="channel.id">
          <a :href="channel.url" target="_blank" rel="noopener noreferrer">{{
            channel.title
          }}</a><span v-if="index < channels.length - 1">、</span> </template
        >，或拨打 <a href="tel:12333">12333</a> 服务热线。
      </li>
      <li>填历史年限、平均指数和账户余额：从记录单抄到 B 区，不知道可以先估。</li>
      <li>选未来缴费策略：在 C 区设置缴费指数或工资基数，结果会自动更新。</li>
    </ol>
  </aside>
</template>
