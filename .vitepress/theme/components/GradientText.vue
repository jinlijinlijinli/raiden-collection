<script setup>
import { computed, onBeforeUnmount, onMounted, ref, useSlots } from 'vue'
import './GradientText.css'

const props = defineProps({
  className: { type: String, default: '' },
  colors: { type: Array, default: () => ['#5227FF', '#FF9FFC', '#B497CF'] },
  animationSpeed: { type: Number, default: 8 },
  variant: { type: String, default: 'linear' },
  angle: { type: Number, default: 90 },
  scale: { type: Number, default: 3 },
  glow: { type: Number, default: 0 },
  showBorder: { type: Boolean, default: false },
  borderWidth: { type: Number, default: 1.5 },
  pauseOnHover: { type: Boolean, default: false }
})

const root = ref(null)
const slots = useSlots()
const text = computed(() => (slots.default?.() ?? []).map(node => node.children ?? '').join(''))
const palette = computed(() => props.colors.length > 1 ? props.colors : [props.colors[0] || '#fff', props.colors[0] || '#fff'])
const initialGradient = computed(() => `linear-gradient(${props.angle}deg, ${[...palette.value, palette.value[0]].join(', ')})`)
const rootStyle = computed(() => ({
  '--gt-gradient': initialGradient.value,
  '--gt-border': `${props.borderWidth}px`,
  '--gt-glow': Math.min(1, Math.max(0, props.glow))
}))

let frame = 0
let observer
let last = 0
let elapsed = 0
let inside = false
let visible = true

function paint() {
  if (!root.value) return
  const colors = palette.value
  const cycle = elapsed / Math.max(0.2, props.animationSpeed)
  const spin = cycle * Math.PI * 2
  const scale = Math.min(6, Math.max(1, props.scale))
  const blobs = colors.map((color, index) => {
    const rate = 0.55 + ((index * 0.618) % 1) * 0.5
    const x = 50 + 44 * Math.sin(spin * rate + index * 2.1)
    const y = 50 + 40 * Math.sin(spin * (rate * 0.83 + 0.21) + index * 1.3)
    return `radial-gradient(ellipse ${(22 + 12 * scale).toFixed(1)}% ${(60 + 30 * scale).toFixed(1)}% at ${x.toFixed(2)}% ${y.toFixed(2)}%, ${color} 0%, transparent 100%)`
  })
  const image = props.variant === 'flow'
    ? `${blobs.join(', ')}, linear-gradient(${props.angle}deg, ${colors.join(', ')})`
    : initialGradient.value
  root.value.style.setProperty('--gt-gradient', image)
}

function tick(now) {
  frame = 0
  const delta = Math.min(0.05, Math.max(0, (now - last) / 1000))
  last = now
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!reduced && !(props.pauseOnHover && inside)) elapsed += delta
  paint()
  if (visible && !reduced && !(props.pauseOnHover && inside)) frame = requestAnimationFrame(tick)
}

function wake() {
  if (frame || !visible) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

function onEnter() { inside = true }
function onLeave() { inside = false; wake() }

onMounted(() => {
  paint()
  observer = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting)
    if (visible) wake()
    else {
      cancelAnimationFrame(frame)
      frame = 0
    }
  })
  observer.observe(root.value)
  wake()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
})
</script>

<template>
  <span ref="root" :class="['gradient-text', showBorder && 'gradient-text--border', className]" :style="rootStyle" @pointerenter="onEnter" @pointerleave="onLeave">
    <span class="gradient-text__inner">
      <span class="gradient-text__content"><slot /></span>
      <span v-if="glow > 0" class="gradient-text__glow" aria-hidden="true">{{ text }}</span>
    </span>
  </span>
</template>
