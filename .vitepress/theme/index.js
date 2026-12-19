// https://vitepress.dev/guide/custom-theme
import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import './style.css'
import AudioPlayer from "./components/AudioPlayer.vue"
import { useRouter } from 'vitepress'
import mediumZoom from 'medium-zoom'
import { onMounted, watch, nextTick } from 'vue'
import { useRoute } from 'vitepress'
import giscusTalk from 'vitepress-plugin-comment-with-giscus'
import { useData } from 'vitepress'  // 保留这个导入，其他地方需要用到 useData
import backtotop from "./components/backtotop.vue";
import GradientText from './components/GradientText.vue'
import StrokeText from './components/StrokeText.vue'
import HomeColorBends from './components/HomeColorBends.vue'
import './style/blur.css'
import './style/sidebarIcon.css';
/* .vitepress/theme/style/index.css */
import './style/marker.css';

/** @type {import('vitepress').Theme} */
export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    // 注册全局组件
    app.component('AudioPlayer', AudioPlayer)
    app.component('GradientText', GradientText)
  },


  Layout: () => {
    return h(DefaultTheme.Layout, null, {
      'layout-top': () => h(HomeColorBends),
      'home-hero-info-before': () => [
        h(GradientText, {
          className: 'raiden-hero-gradient-title',
          colors: ['#9572cd', '#6e6dc9', '#5b569d', '#474173'],
          animationSpeed: 8,
          variant: 'flow',
          glow: 0.4
        }, () => '雷电将军文本档案'),
        h(StrokeText, {
          className: 'raiden-hero-stroke-title',
          text: 'Character textual archive',
          strokeColor: '#6547af',
          strokeStyle: 'solid',
          strokeWidth: 1.4,
          dashLength: 10,
          drawDuration: 1.6,
          fillDelay: 0.2,
          stagger: 0.05,
          ease: 'power2.out',
          trigger: 'mount',
          fillMode: 'wipe',
          wipeFrom: 'left',
          fontSize: 60,
          fontWeight: 800,
          letterSpacing: -4,
          marching: false,
          hoverRedraw: true,
          shadow: false,
          fillColor: null,
          shadowColor: null
        })
      ],
      'doc-footer-before': () => h(backtotop), // 使用 doc-footer-before 插槽
    });
  },

  setup() {
    const { frontmatter, isDark } = useData();
    const route = useRoute();

    // Override only the rendered theme; leave the saved document preference alone.
    const syncPageAppearance = () => {
      document.documentElement.classList.toggle('dark', frontmatter.value.layout === 'home' || isDark.value)
    }
    onMounted(syncPageAppearance)
    watch([() => route.path, () => frontmatter.value.layout, isDark], syncPageAppearance, { flush: 'post' })

    const initZoom = () => {
      // mediumZoom('[data-zoomable]', { background: 'var(--vp-c-bg)' }); // 默认
      mediumZoom('.main img', { background: 'var(--vp-c-bg)' }); // 不显式添加{data-zoomable}的情况下为所有图像启用此功能
    };
    onMounted(() => {
      initZoom();
    });
    watch(
      () => route.path,
      () => nextTick(() => initZoom())
    );

    const router = useRouter()
    router.onAfterRouteChange = (to) => {
      const activeLink = document.querySelector('.vp-sidebar .active')
      if (activeLink) {
        activeLink.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }

    // giscus配置
    giscusTalk({
      repo: 'jinlijinlijinli/raiden-collection', //仓库
      repoId: 'R_kgDOQ9al4A', //仓库ID
      category: 'General', // 讨论分类
      categoryId: 'DIC_kwDOQ9al4M4C1MLr', //讨论分类ID
      mapping: 'pathname',
      inputPosition: 'bottom',
      lang: 'zh-CN',
    },
      {
        frontmatter, route
      },
      //默认值为true，表示已启用，此参数可以忽略；
      //如果为false，则表示未启用
      //您可以使用“comment:true”序言在页面上单独启用它
      true
    );
  },

  // enhanceApp({ app, router, siteData }) {
  //   // ...
  // }
}
