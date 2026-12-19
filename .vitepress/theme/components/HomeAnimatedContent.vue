<script setup>
import { computed } from 'vue'
import { useRoute } from 'vitepress'
import AnimatedContent from './AnimatedContent.vue'

const route = useRoute()
const isHome = computed(() => route.path === '/')
</script>

<template>
  <template v-if="isHome">
    <AnimatedContent
      target-selector=".VPHome .VPHero .main > *, .VPHome .VPHero .image-container"
      :distance="0"
      direction="vertical"
      :duration="0.8"
      ease="power3.out"
      :blur="0"
      :stagger="0.08"
      :threshold="0.1"
      trigger="mount"
    />
    <AnimatedContent
      target-selector=".VPHome .VPFeatures .item"
      trigger-selector=".VPHome .VPFeatures"
      :distance="0"
      direction="vertical"
      :duration="0.8"
      ease="power3.out"
      :blur="0"
      :stagger="0.08"
      :threshold="0.1"
    />
  </template>
</template>
