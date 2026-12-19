<script setup>
import { computed } from 'vue'
import { useRoute } from 'vitepress'
import ColorBends from './ColorBends.vue'

const route = useRoute()
const isHome = computed(() => route.path === '/')
</script>

<template>
  <div v-if="isHome" class="home-color-bends">
    <ColorBends
      :colors="['#2c205c', '#522c94', '#29143d']"
      :rotation="90"
      :speed="0.2"
      :scale="1"
      :frequency="1"
      :warp-strength="1"
      :mouse-influence="1"
      :noise="0.15"
      :parallax="0.5"
      :iterations="1"
      :intensity="1.5"
      :band-width="6"
      transparent
    />
  </div>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  :global(.Layout:has(.home-color-bends) .VPNav),
  :global(.Layout:has(.home-color-bends) .VPFooter),
  .home-color-bends :deep(.color-bends-container) {
    animation: raiden-home-appear 500ms ease-out 100ms both;
  }

  :global(.VPHome .VPHero .main > *),
  :global(.VPHome .VPHero .image-container) {
    animation: raiden-home-appear 520ms ease-out 170ms both;
  }

  :global(.VPHome .VPHero .actions),
  :global(.VPHome .VPFeatures .item) {
    animation: raiden-home-appear 560ms ease-out 240ms both;
  }
}

@keyframes raiden-home-appear {
  from { opacity: 0; }
  to { opacity: 1; }
}

.home-color-bends {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background: #100d16;
}

@media (max-width: 767px) and (orientation: portrait) {
  .home-color-bends :deep(.color-bends-container) {
    /* Render a wider composition and crop it instead of squeezing the waves. */
    width: max(100%, 105svh);
    left: 50%;
    transform-origin: 50% 29%;
    transform: translateX(-59%) skewX(-29deg);
  }

  .home-color-bends::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to bottom,
      transparent 26%,
      rgb(16 13 22 / 96%) 46%,
      rgb(16 13 22 / 94%) 61%,
      rgb(16 13 22 / 89%) 100%
    );
  }
}
</style>
