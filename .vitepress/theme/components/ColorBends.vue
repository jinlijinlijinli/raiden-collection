<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import './ColorBends.css'

const MAX_COLORS = 8
const props = defineProps({
  colors: { type: Array, default: () => [] },
  rotation: { type: Number, default: 90 },
  speed: { type: Number, default: 0.2 },
  transparent: { type: Boolean, default: true },
  autoRotate: { type: Number, default: 0 },
  scale: { type: Number, default: 1 },
  frequency: { type: Number, default: 1 },
  warpStrength: { type: Number, default: 1 },
  mouseInfluence: { type: Number, default: 1 },
  parallax: { type: Number, default: 0.5 },
  noise: { type: Number, default: 0.15 },
  iterations: { type: Number, default: 1 },
  intensity: { type: Number, default: 1.5 },
  bandWidth: { type: Number, default: 6 }
})

const containerRef = ref(null)
let renderer, material, geometry, resizeObserver, clock, raf
const pointerTarget = new THREE.Vector2()
const pointerCurrent = new THREE.Vector2()

const vert = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}`

const frag = `
#define MAX_COLORS ${MAX_COLORS}
uniform vec2 uCanvas;
uniform float uTime;
uniform float uSpeed;
uniform vec2 uRot;
uniform int uColorCount;
uniform vec3 uColors[MAX_COLORS];
uniform int uTransparent;
uniform float uScale;
uniform float uFrequency;
uniform float uWarpStrength;
uniform vec2 uPointer;
uniform float uMouseInfluence;
uniform float uParallax;
uniform float uNoise;
uniform int uIterations;
uniform float uIntensity;
uniform float uBandWidth;
varying vec2 vUv;

void main() {
  float t = uTime * uSpeed;
  vec2 p = vUv * 2.0 - 1.0;
  p += uPointer * uParallax * 0.1;
  vec2 rp = vec2(p.x * uRot.x - p.y * uRot.y, p.x * uRot.y + p.y * uRot.x);
  vec2 q = vec2(rp.x * (uCanvas.x / uCanvas.y), rp.y);
  q /= max(uScale, 0.0001);
  q /= 0.5 + 0.2 * dot(q, q);
  q += 0.2 * cos(t) - 7.56;
  vec2 toward = (uPointer - rp);
  q += toward * uMouseInfluence * 0.2;

  for (int j = 0; j < 5; j++) {
    if (j >= uIterations - 1) break;
    vec2 rr = sin(1.5 * (q.yx * uFrequency) + 2.0 * cos(q * uFrequency));
    q += (rr - q) * 0.15;
  }

  vec3 col = vec3(0.0);
  float a = 1.0;
  if (uColorCount > 0) {
    vec2 s = q;
    vec3 sumCol = vec3(0.0);
    float cover = 0.0;
    for (int i = 0; i < MAX_COLORS; ++i) {
      if (i >= uColorCount) break;
      s -= 0.01;
      vec2 r = sin(1.5 * (s.yx * uFrequency) + 2.0 * cos(s * uFrequency));
      float m0 = length(r + sin(5.0 * r.y * uFrequency - 3.0 * t + float(i)) / 4.0);
      float kBelow = clamp(uWarpStrength, 0.0, 1.0);
      float kMix = pow(kBelow, 0.3);
      float gain = 1.0 + max(uWarpStrength - 1.0, 0.0);
      vec2 disp = (r - s) * kBelow;
      vec2 warped = s + disp * gain;
      float m1 = length(warped + sin(5.0 * warped.y * uFrequency - 3.0 * t + float(i)) / 4.0);
      float m = mix(m0, m1, kMix);
      float w = 1.0 - exp(-uBandWidth / exp(uBandWidth * m));
      sumCol += uColors[i] * w;
      cover = max(cover, w);
    }
    col = clamp(sumCol, 0.0, 1.0);
    a = uTransparent > 0 ? cover : 1.0;
  }

  col *= uIntensity;
  if (uNoise > 0.0001) {
    float n = fract(sin(dot(gl_FragCoord.xy + vec2(uTime), vec2(12.9898, 78.233))) * 43758.5453123);
    col += (n - 0.5) * uNoise;
    col = clamp(col, 0.0, 1.0);
  }
  vec3 rgb = uTransparent > 0 ? col * a : col;
  gl_FragColor = vec4(rgb, a);
}`

// React Bits deliberately passes byte-normalized sRGB values directly to the
// shader. Do not use THREE.Color here; its linear conversion shifts these
// purple values darker and bluer.
const toVec3 = hex => {
  const h = hex.replace('#', '').trim()
  const rgb = h.length === 3
    ? [h[0] + h[0], h[1] + h[1], h[2] + h[2]]
    : [h.slice(0, 2), h.slice(2, 4), h.slice(4, 6)]
  return new THREE.Vector3(...rgb.map(value => parseInt(value, 16) / 255))
}

const syncUniforms = () => {
  if (!material) return
  const u = material.uniforms
  u.uSpeed.value = props.speed
  u.uScale.value = props.scale
  u.uFrequency.value = props.frequency
  u.uWarpStrength.value = props.warpStrength
  u.uMouseInfluence.value = props.mouseInfluence
  u.uParallax.value = props.parallax
  u.uNoise.value = props.noise
  u.uIterations.value = props.iterations
  u.uIntensity.value = props.intensity
  u.uBandWidth.value = props.bandWidth
  u.uTransparent.value = props.transparent ? 1 : 0
  const next = props.colors.filter(Boolean).slice(0, MAX_COLORS).map(toVec3)
  for (let i = 0; i < MAX_COLORS; i++) {
    if (i < next.length) u.uColors.value[i].copy(next[i])
    else u.uColors.value[i].set(0, 0, 0)
  }
  u.uColorCount.value = next.length
  renderer?.setClearColor(0x000000, props.transparent ? 0 : 1)
}

const resize = () => {
  const container = containerRef.value
  if (!container || !renderer || !material) return
  const width = container.clientWidth || 1
  const height = container.clientHeight || 1
  renderer.setSize(width, height, false)
  material.uniforms.uCanvas.value.set(width, height)
}

const onPointerMove = event => {
  const rect = containerRef.value?.getBoundingClientRect()
  if (!rect) return
  pointerTarget.set(
    ((event.clientX - rect.left) / (rect.width || 1)) * 2 - 1,
    -(((event.clientY - rect.top) / (rect.height || 1)) * 2 - 1)
  )
}

onMounted(() => {
  const container = containerRef.value
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  geometry = new THREE.PlaneGeometry(2, 2)
  material = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uCanvas: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
      uSpeed: { value: props.speed }, uRot: { value: new THREE.Vector2(1, 0) },
      uColorCount: { value: 0 },
      uColors: { value: Array.from({ length: MAX_COLORS }, () => new THREE.Vector3()) },
      uTransparent: { value: props.transparent ? 1 : 0 }, uScale: { value: props.scale },
      uFrequency: { value: props.frequency }, uWarpStrength: { value: props.warpStrength },
      uPointer: { value: new THREE.Vector2() }, uMouseInfluence: { value: props.mouseInfluence },
      uParallax: { value: props.parallax }, uNoise: { value: props.noise },
      uIterations: { value: props.iterations }, uIntensity: { value: props.intensity },
      uBandWidth: { value: props.bandWidth }
    },
    premultipliedAlpha: true,
    transparent: true
  })
  scene.add(new THREE.Mesh(geometry, material))

  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: true })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block'
  container.appendChild(renderer.domElement)
  syncUniforms()
  resize()

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  clock = new THREE.Clock()
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const loop = () => {
    const delta = reduceMotion ? 0 : clock.getDelta()
    const elapsed = reduceMotion ? 2.4 : clock.elapsedTime
    material.uniforms.uTime.value = elapsed
    const radians = THREE.MathUtils.degToRad((props.rotation % 360) + props.autoRotate * elapsed)
    material.uniforms.uRot.value.set(Math.cos(radians), Math.sin(radians))
    pointerCurrent.lerp(pointerTarget, Math.min(1, delta * 8))
    material.uniforms.uPointer.value.copy(pointerCurrent)
    renderer.render(scene, camera)
    if (!reduceMotion) raf = requestAnimationFrame(loop)
  }
  loop()
})

watch(props, syncUniforms, { deep: true })

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  resizeObserver?.disconnect()
  window.removeEventListener('pointermove', onPointerMove)
  geometry?.dispose()
  material?.dispose()
  renderer?.dispose()
  renderer?.forceContextLoss()
  renderer?.domElement?.remove()
})
</script>

<template><div ref="containerRef" class="color-bends-container" aria-hidden="true" /></template>
