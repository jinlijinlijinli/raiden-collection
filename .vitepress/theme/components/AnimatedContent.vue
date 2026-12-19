<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const WIPES = {
  up: 'linear-gradient(to top, #000 calc(var(--ac-wipe) * 140% - 40%), transparent calc(var(--ac-wipe) * 140%))',
  down: 'linear-gradient(to bottom, #000 calc(var(--ac-wipe) * 140% - 40%), transparent calc(var(--ac-wipe) * 140%))',
  left: 'linear-gradient(to left, #000 calc(var(--ac-wipe) * 140% - 40%), transparent calc(var(--ac-wipe) * 140%))',
  right: 'linear-gradient(to right, #000 calc(var(--ac-wipe) * 140% - 40%), transparent calc(var(--ac-wipe) * 140%))',
  center: 'radial-gradient(farthest-corner at 50% 50%, #000 calc(var(--ac-wipe) * 140% - 40%), transparent calc(var(--ac-wipe) * 140%))'
}

const props = defineProps({
  distance: { type: Number, default: 100 },
  direction: { type: String, default: 'vertical' },
  reverse: Boolean,
  duration: { type: Number, default: 0.8 },
  ease: { type: String, default: 'power3.out' },
  initialOpacity: { type: Number, default: 0 },
  animateOpacity: { type: Boolean, default: true },
  scale: { type: Number, default: 1 },
  blur: { type: Number, default: 0 },
  rotate: { type: Number, default: 0 },
  tilt: { type: Number, default: 0 },
  wipe: { type: String, default: 'none' },
  threshold: { type: Number, default: 0.1 },
  delay: { type: Number, default: 0 },
  stagger: { type: Number, default: 0 },
  staggerFrom: { type: String, default: 'start' },
  trigger: { type: String, default: 'scroll' },
  once: { type: Boolean, default: true },
  scrub: { type: [Boolean, Number], default: false },
  targetSelector: { type: String, default: '' },
  triggerSelector: { type: String, default: '' }
})

const rootRef = ref(null)
let context

onMounted(async () => {
  await nextTick()
  gsap.registerPlugin(ScrollTrigger)
  const root = rootRef.value
  const externalTargets = props.targetSelector
    ? Array.from(document.querySelectorAll(props.targetSelector))
    : []
  const targets = externalTargets.length
    ? externalTargets
    : (props.stagger > 0 && root.children.length ? Array.from(root.children) : [root])
  if (!targets.length) return

  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  const horizontal = props.direction === 'horizontal'
  const axis = horizontal ? 'x' : 'y'
  const sign = props.reverse ? -1 : 1
  const mask = WIPES[props.wipe]

  context = gsap.context(() => {
    gsap.set(root, { visibility: 'visible' })
    if (reduce) {
      gsap.set(targets, { opacity: 1, x: 0, y: 0, clearProps: 'filter,transform' })
      return
    }

    const from = {
      [axis]: props.distance * sign,
      scale: props.scale,
      opacity: props.animateOpacity ? props.initialOpacity : 1
    }
    const to = {
      [axis]: 0,
      scale: 1,
      opacity: 1,
      duration: props.duration,
      ease: props.ease
    }
    if (props.blur > 0) {
      from.filter = `blur(${props.blur}px)`
      to.filter = 'blur(0px)'
    }
    if (props.rotate) {
      from.rotation = props.rotate * sign
      to.rotation = 0
    }
    if (props.tilt) {
      const tiltAxis = horizontal ? 'rotationY' : 'rotationX'
      from[tiltAxis] = horizontal ? -props.tilt * sign : props.tilt * sign
      to[tiltAxis] = 0
      from.transformPerspective = 900
      to.transformPerspective = 900
    }
    if (mask) {
      gsap.set(targets, { maskImage: mask, webkitMaskImage: mask })
      from['--ac-wipe'] = 0
      to['--ac-wipe'] = 1
    }
    if (props.stagger > 0) to.stagger = { each: props.stagger, from: props.staggerFrom }

    const timeline = gsap.timeline({
      paused: true,
      onComplete: () => {
        if (!props.scrub) {
          gsap.set(targets, { clearProps: mask ? 'filter,transform,maskImage,webkitMaskImage' : 'filter,transform' })
        }
      }
    })
    timeline.fromTo(targets, from, to, props.scrub ? 0 : Math.max(props.delay, 0))

    if (props.trigger === 'mount') {
      timeline.play()
      return
    }

    const triggerElement = props.triggerSelector
      ? document.querySelector(props.triggerSelector)
      : targets[0]
    const start = `top ${(1 - props.threshold) * 100}%`
    ScrollTrigger.create({
      trigger: triggerElement,
      start,
      once: props.once,
      scrub: props.scrub === true ? true : (props.scrub || false),
      animation: props.scrub ? timeline : undefined,
      onEnter: props.scrub ? undefined : () => timeline.play(),
      onLeaveBack: props.once || props.scrub ? undefined : () => timeline.reverse()
    })
  }, root)
})

onBeforeUnmount(() => context?.revert())
</script>

<template>
  <div ref="rootRef" class="animated-content" :class="{ 'animated-content--bridge': targetSelector }">
    <slot />
  </div>
</template>

<style scoped>
.animated-content { visibility: hidden; }
.animated-content--bridge { display: none; }
</style>
