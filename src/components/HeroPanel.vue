<script setup>
defineEmits(["start"]);
</script>

<template>
  <section class="hero" data-testid="hero">
    <div class="hero__copy">
      <p class="hero__eyebrow">北京 · 养老金测算</p>
      <h2 class="hero__title">你退休后，<br />每月能领多少？</h2>
      <p class="hero__subtitle">按北京官方数据，30 秒估算首月养老金与回本年限。</p>
      <ul class="hero__trust" aria-label="工具特点">
        <li>北京官方数据</li>
        <li>本地计算，不上传</li>
        <li>免费，无需登录</li>
      </ul>
      <button class="button hero__cta" type="button" data-testid="hero-cta" @click="$emit('start')">
        开始测算
      </button>
      <p class="hero__note">不是官方核定系统，结果仅供参考。</p>
    </div>

    <div class="hero__visual">
      <svg viewBox="0 0 320 220" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="hero-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#dbeafe" />
            <stop offset="100%" stop-color="#ecfdf3" />
          </linearGradient>
        </defs>
        <circle cx="172" cy="108" r="96" fill="url(#hero-sky)" />

        <!-- 雨伞：代表保障 -->
        <path
          d="M78 92c8-30 31-48 62-48s54 18 62 48c-14-8-28-8-42 0-13-8-27-8-40 0-14-8-28-8-42 0Z"
          fill="#1d4ed8"
        />
        <path
          d="M140 92v58c0 12 8 20 19 20"
          fill="none"
          stroke="#1d4ed8"
          stroke-width="6"
          stroke-linecap="round"
        />
        <path d="M78 92h124" stroke="#1e40af" stroke-width="4" stroke-linecap="round" />

        <!-- 增长柱与曲线 -->
        <rect x="192" y="126" width="22" height="44" rx="5" fill="#93c5fd" />
        <rect x="224" y="106" width="22" height="64" rx="5" fill="#60a5fa" />
        <rect x="256" y="82" width="22" height="88" rx="5" fill="#1d4ed8" />
        <path
          d="M196 120l34-22 32-20"
          fill="none"
          stroke="#f59e0b"
          stroke-width="5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <circle cx="262" cy="78" r="7" fill="#f59e0b" />

        <!-- 硬币 -->
        <ellipse cx="104" cy="170" rx="30" ry="10" fill="#fbbf24" />
        <ellipse cx="104" cy="164" rx="30" ry="10" fill="#fde68a" />
        <ellipse cx="104" cy="158" rx="30" ry="10" fill="#f59e0b" opacity="0.85" />
      </svg>
    </div>
  </section>
</template>
