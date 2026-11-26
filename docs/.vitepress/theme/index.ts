import { defineAsyncComponent } from 'vue'
import DefaultTheme from 'vitepress/theme'
import './styles/cjf-demos.css'

const CjfDemos = defineAsyncComponent(() => import('./components/CjfDemos.vue'))

export default {
  extends: DefaultTheme,
  enhanceApp ({ app }) {
    app.component('CjfDemos', CjfDemos)
  }
}
