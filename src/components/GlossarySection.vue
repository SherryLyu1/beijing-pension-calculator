<script setup>
import { GLOSSARY, GLOSSARY_IDS } from "../config/glossary.js";
</script>

<template>
  <details class="glossary" data-testid="glossary">
    <summary class="glossary__summary">术语表</summary>
    <dl class="glossary__list">
      <div v-for="id in GLOSSARY_IDS" :key="id" class="glossary__item">
        <dt>{{ GLOSSARY[id].term }}</dt>
        <dd>{{ GLOSSARY[id].definition }}</dd>
      </div>
    </dl>
  </details>
</template>
