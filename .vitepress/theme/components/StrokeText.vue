<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import './StrokeText.css'

const props = defineProps({
  text: { type: String, default: 'Draw Attention' },
  strokeColor: { type: String, default: '#A78BFA' },
  fillColor: { type: String, default: null },
  strokeWidth: { type: Number, default: 1.4 },
  drawDuration: { type: Number, default: 1.6 },
  fillDelay: { type: Number, default: 0.2 },
  stagger: { type: Number, default: 0.05 },
  ease: { type: String, default: 'power2.out' },
  trigger: { type: String, default: 'mount' },
  fillMode: { type: String, default: 'wipe' },
  wipeFrom: { type: String, default: 'left' },
  fontSize: { type: Number, default: 128 },
  fontWeight: { type: Number, default: 800 },
  fontFamily: { type: String, default: 'inherit' },
  letterSpacing: { type: Number, default: -4 },
  reverse: { type: Boolean, default: false },
  strokeStyle: { type: String, default: 'solid' },
  dashLength: { type: Number, default: 10 },
  marching: { type: Boolean, default: false },
  hoverRedraw: { type: Boolean, default: false },
  shadow: { type: Boolean, default: false },
  shadowColor: { type: String, default: null },
  className: { type: String, default: '' }
})

const root = ref(null)
const outline = ref(null)
const wipe = ref(null)
const box = ref(null)
const characters = computed(() => Array.from(props.text ?? ''))
const uid = `stroke-${Math.random().toString(36).slice(2)}`
const wipeId = `${uid}-wipe`
const dash = computed(() => Math.max(props.fontSize * 7, 200))
const resolvedFill = computed(() => props.fillColor || 'currentColor')
const textStyle = computed(() => ({
  fontFamily: props.fontFamily,
  fontSize: `${props.fontSize}px`,
  fontWeight: props.fontWeight,
  letterSpacing: `${props.letterSpacing}px`
}))
const viewBox = computed(() => box.value
  ? `${box.value.x} ${box.value.y} ${box.value.width} ${box.value.height}`
  : `0 ${-props.fontSize} 600 ${props.fontSize * 1.3}`)

let timeline
let redraw
let resizeObserver

function wipeFrames() {
  const end = { ...box.value }
  if (props.wipeFrom === 'right') return { start: { ...end, x: end.x + end.width, width: 0 }, end }
  if (props.wipeFrom === 'top') return { start: { ...end, height: 0 }, end }
  if (props.wipeFrom === 'bottom') return { start: { ...end, y: end.y + end.height, height: 0 }, end }
  return { start: { ...end, width: 0 }, end }
}

async function measure() {
  await nextTick()
  if (!outline.value) return
  const bounds = outline.value.getBBox()
  if (!bounds.width) return
  const pad = Math.max(props.strokeWidth || 1, props.fontSize * 0.1)
  box.value = { x: bounds.x - pad, y: bounds.y - pad, width: bounds.width + pad * 2, height: bounds.height + pad * 2 }
  await nextTick()
  animate()
}

function setStart(strokes, fills, frames) {
  gsap.killTweensOf([...strokes, ...fills, wipe.value].filter(Boolean))
  gsap.set(strokes, { strokeDasharray: dash.value, strokeDashoffset: dash.value, strokeOpacity: 1 })
  gsap.set(fills, { opacity: props.fillMode === 'wipe' ? 1 : 0 })
  if (wipe.value) gsap.set(wipe.value, { attr: frames.start })
}

function animate() {
  if (!root.value || !box.value) return
  timeline?.kill()
  const strokes = [...root.value.querySelectorAll('[data-stroke-char]')]
  const fills = [...root.value.querySelectorAll('[data-fill-char]')]
  const frames = wipeFrames()
  setStart(strokes, fills, frames)
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    gsap.set(strokes, { strokeDashoffset: 0 })
    if (wipe.value) gsap.set(wipe.value, { attr: frames.end })
    return
  }
  const stagger = props.reverse ? { each: props.stagger, from: 'end' } : props.stagger
  timeline = gsap.timeline({ paused: props.trigger === 'hover' })
    .to(strokes, { strokeDashoffset: 0, duration: props.drawDuration, ease: props.ease, stagger }, 0)
  if (props.fillMode === 'wipe' && wipe.value) {
    timeline.to(wipe.value, { attr: frames.end, duration: Math.max(.4, props.drawDuration * .5), ease: 'power2.inOut' }, props.drawDuration + props.fillDelay)
  } else if (props.fillMode !== 'none') {
    timeline.to(fills, { opacity: 1, duration: Math.max(.4, props.drawDuration * .5), ease: 'power2.out', stagger }, props.drawDuration + props.fillDelay)
  }
  if (props.trigger !== 'hover') timeline.play(0)
}

function onEnter() {
  if (props.trigger === 'hover') return animate()
  if (!props.hoverRedraw || !timeline || timeline.progress() < 1 || redraw?.isActive()) return
  const strokes = [...root.value.querySelectorAll('[data-stroke-char]')]
  const stagger = props.reverse ? { each: props.stagger, from: 'end' } : props.stagger
  redraw?.kill()
  redraw = gsap.timeline()
    .to(strokes, { strokeOpacity: 0, duration: .2, ease: 'power1.out' })
    .set(strokes, { strokeDashoffset: dash.value, strokeOpacity: 1 })
    .to(strokes, { strokeDashoffset: 0, duration: props.drawDuration * .8, ease: props.ease, stagger })
}

onMounted(() => {
  measure()
  document.fonts?.ready?.then(measure).catch(() => {})
  resizeObserver = new ResizeObserver(measure)
  resizeObserver.observe(root.value)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  timeline?.kill()
  redraw?.kill()
})
</script>

<template>
  <span ref="root" :class="['stroke-text', trigger === 'hover' && 'stroke-text--hover', className]" :style="{ '--stroke-text-width': box ? `${box.width}px` : '600px' }" role="img" :aria-label="text" @pointerenter="onEnter">
    <svg class="stroke-text__svg" :viewBox="viewBox" preserveAspectRatio="xMidYMid meet" aria-hidden="true" :style="box ? null : { visibility: 'hidden' }">
      <defs>
        <clipPath v-if="fillMode === 'wipe' && box" :id="wipeId" clipPathUnits="userSpaceOnUse">
          <rect ref="wipe" :x="box.x" :y="box.y" :width="0" :height="box.height" />
        </clipPath>
      </defs>
      <text ref="outline" class="stroke-text__stroke" x="0" y="0" fill="none" :stroke="strokeColor" :stroke-width="strokeWidth" stroke-linejoin="round" stroke-linecap="round" :style="textStyle">
        <tspan v-for="(character, index) in characters" :key="`s-${index}`" data-stroke-char>{{ character }}</tspan>
      </text>
      <text class="stroke-text__fill" x="0" y="0" :fill="resolvedFill" stroke="none" :style="textStyle" :clip-path="fillMode === 'wipe' && box ? `url(#${wipeId})` : null">
        <tspan v-for="(character, index) in characters" :key="`f-${index}`" data-fill-char>{{ character }}</tspan>
      </text>
    </svg>
  </span>
</template>
